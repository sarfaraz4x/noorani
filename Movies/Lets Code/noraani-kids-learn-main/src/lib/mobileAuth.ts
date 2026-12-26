export function indianMobileNumber(input: string) {
  const number = input.trim().replace(/[\s()-]/g, "");
  const match = /^(?:(?:\+?91)|0)?([6-9]\d{9})$/.exec(number);
  return match ? `+91${match[1]}` : null;
}

export function mobileAuthError(error: unknown) {
  const code = (error as { code?: string } | null)?.code;
  if (code === "otp_expired") {
    return "That code is incorrect or has expired. Check the SMS or request a new code.";
  }
  if (code?.includes("rate_limit")) {
    return "Too many requests. Please wait before trying again.";
  }
  if (code === "sms_send_failed" || code?.startsWith("hook_") || code === "phone_provider_disabled") {
    return "We couldn’t send the SMS. Try again later or continue with Google or email.";
  }
  if (error instanceof Error && /network|fetch/i.test(error.message)) {
    return "Check your internet connection and try again.";
  }
  return error instanceof Error ? error.message : "Sign-in could not finish. Please try again.";
}
