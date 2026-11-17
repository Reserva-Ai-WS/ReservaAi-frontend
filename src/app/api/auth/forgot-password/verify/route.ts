import { encaminharAuth } from "@/server/authProxy";

// POST /api/auth/forgot-password/verify -> POST /auth/forgot-password/verify (checks the code)
export const POST = (request: Request) =>
    encaminharAuth(request, "/auth/forgot-password/verify", ["username", "code"]);
