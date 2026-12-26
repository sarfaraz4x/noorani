import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";

export default function ResetPassword() {
  const { updatePassword } = useAuth(); const [password, setPassword] = useState(""); const [message, setMessage] = useState(""); const [done, setDone] = useState(false);
  return <div className="grid min-h-screen place-items-center bg-slate-50 p-4"><Card className="w-full max-w-md"><CardHeader><CardTitle>Choose a new password</CardTitle></CardHeader><CardContent>{done ? <div><p>{message}</p><Button asChild className="mt-4"><Link to="/auth?method=email">Return to sign in</Link></Button></div> : <form className="space-y-4" onSubmit={async (event) => { event.preventDefault(); const { error } = await updatePassword(password); setMessage(error?.message || "Your password has been updated."); setDone(!error); }}><div><Label htmlFor="new-password">New password</Label><Input id="new-password" type="password" minLength={8} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></div><Button className="w-full">Update password</Button>{message && <p className="text-sm text-destructive">{message}</p>}</form>}</CardContent></Card></div>;
}
