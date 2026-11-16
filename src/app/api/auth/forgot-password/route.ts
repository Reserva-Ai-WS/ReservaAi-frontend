import { encaminharAuth } from "@/server/authProxy";

// POST /api/auth/forgot-password -> POST /auth/forgot-password (sends the code by e-mail)
export const POST = (request: Request) => encaminharAuth(request, "/auth/forgot-password", ["username"]);
