import { encaminharAuth } from "@/server/authProxy";

// POST /api/auth/forgot-password/reset -> POST /auth/forgot-password/reset (code + new password)
export const POST = (request: Request) =>
    encaminharAuth(request, "/auth/forgot-password/reset", ["username", "code", "newPassword"]);
