// Creates a short-lived, single-object Cloudflare R2 upload URL.
// R2 credentials remain server-side; authenticated teachers upload directly to R2.

import { createClient } from 'npm:@supabase/supabase-js@2';
import { AwsClient } from 'npm:aws4fetch@1.0.20';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Max-Age': '86400',
};

const allowedKinds = new Set(['thumbnail', 'video', 'audio', 'resource']);
const allowedTypes = new Set([
    'video/mp4', 'video/webm', 'video/quicktime', 'video/x-m4v',
    'application/pdf',
    'image/jpeg', 'image/png', 'image/webp', 'image/gif',
    'audio/mpeg', 'audio/mp4', 'audio/wav', 'audio/ogg', 'audio/aac', 'audio/x-m4a',
]);
const maxFileBytes = 5 * 1024 * 1024 * 1024;

const jsonResponse = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
});

const safeFileName = (name: string) =>
    name.normalize('NFKD').replace(/[^\w.-]+/g, '-').replace(/-+/g, '-').toLowerCase().slice(-160);

const encodeObjectKey = (key: string) =>
    key.split('/').map((segment) => encodeURIComponent(segment)).join('/');

Deno.serve(async (request: Request) => {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders });

    const accountId = Deno.env.get('R2_ACCOUNT_ID');
    const accessKeyId = Deno.env.get('R2_ACCESS_KEY_ID');
    const secretAccessKey = Deno.env.get('R2_SECRET_ACCESS_KEY');
    const bucketName = Deno.env.get('R2_BUCKET_NAME');
    const endpointOverride = Deno.env.get('R2_S3_ENDPOINT');
    const publicBase = (Deno.env.get('R2_PUBLIC_BASE_URL') || 'https://pub-4380c73d2bd04036a7d868bbd8a9fcea.r2.dev').replace(/\/$/, '');
    if (!accountId || !accessKeyId || !secretAccessKey || !bucketName) {
        return jsonResponse({
            error: 'R2 uploads are not configured on the server.',
            action: 'Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and R2_BUCKET_NAME as Edge Function secrets.',
        }, 503);
    }

    const endpoint = (endpointOverride || `https://${accountId}.r2.cloudflarestorage.com`).replace(/\/$/, '');
    const signer = new AwsClient({
        accessKeyId,
        secretAccessKey,
        service: 's3',
        region: 'auto',
    });

    // Stable playback endpoint for private buckets. The object key contains a
    // random UUID; each request is redirected to a short-lived signed R2 URL.
    if (request.method === 'GET') {
        const objectKey = new URL(request.url).searchParams.get('key') || '';
        const validKey = /^courses\/[0-9a-f-]{36}\/[0-9a-f-]{36}\/(thumbnail|video|audio|resource)\/[a-z0-9][a-z0-9._-]*$/i.test(objectKey);
        if (!validKey) return jsonResponse({ error: 'Invalid media key.' }, 400);

        const downloadUrl = new URL(`${endpoint}/${encodeURIComponent(bucketName)}/${encodeObjectKey(objectKey)}`);
        downloadUrl.searchParams.set('X-Amz-Expires', '3600');
        const signedDownload = await signer.sign(new Request(downloadUrl, { method: 'GET' }), {
            aws: { signQuery: true },
        });
        return new Response(null, {
            status: 302,
            headers: {
                ...corsHeaders,
                'Location': signedDownload.url,
                'Cache-Control': 'private, no-store',
            },
        });
    }

    if (request.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);

    const authorization = request.headers.get('Authorization');
    if (!authorization?.startsWith('Bearer ')) {
        return jsonResponse({ error: 'Authentication required.' }, 401);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const supabase = createClient(supabaseUrl!, supabaseAnonKey!, {
        global: { headers: { Authorization: authorization } },
        auth: { persistSession: false },
    });
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) return jsonResponse({ error: 'Your session is invalid or expired.' }, 401);

    let body: { courseId?: unknown; kind?: unknown; fileName?: unknown; contentType?: unknown; fileSize?: unknown };
    try {
        body = await request.json() as typeof body;
    } catch {
        return jsonResponse({ error: 'Invalid JSON request.' }, 400);
    }

    const courseId = String(body.courseId || '');
    const kind = String(body.kind || '');
    const fileName = String(body.fileName || '');
    const contentType = String(body.contentType || '').toLowerCase();
    const fileSize = Number(body.fileSize || 0);
    if (!/^[0-9a-f-]{36}$/i.test(courseId)) return jsonResponse({ error: 'Invalid course.' }, 400);
    if (!allowedKinds.has(kind)) return jsonResponse({ error: 'Invalid upload type.' }, 400);
    if (!fileName || !allowedTypes.has(contentType)) return jsonResponse({ error: 'This file type is not allowed.' }, 400);
    if (!Number.isFinite(fileSize) || fileSize <= 0 || fileSize > maxFileBytes) {
        return jsonResponse({ error: 'The file must be between 1 byte and 5 GB.' }, 400);
    }

    const [{ data: profile }, { data: course }] = await Promise.all([
        supabase.from('profiles').select('role').eq('id', user.id).maybeSingle(),
        supabase.from('courses').select('id,teacher_id').eq('id', courseId).maybeSingle(),
    ]);
    const isAdmin = profile?.role === 'super_admin';
    if (!course || (course.teacher_id !== user.id && !isAdmin)) {
        return jsonResponse({ error: 'You do not have permission to upload to this course.' }, 403);
    }

    const objectKey = `courses/${user.id}/${courseId}/${kind}/${crypto.randomUUID()}-${safeFileName(fileName)}`;
    const uploadUrl = new URL(`${endpoint}/${encodeURIComponent(bucketName)}/${encodeObjectKey(objectKey)}`);
    uploadUrl.searchParams.set('X-Amz-Expires', '900');

    const signedRequest = await signer.sign(new Request(uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': contentType },
    }), {
        aws: { signQuery: true },
    });

    return jsonResponse({
        uploadUrl: signedRequest.url,
        objectKey,
        publicUrl: `${publicBase}/${encodeObjectKey(objectKey)}`,
        expiresIn: 900,
    });
});
