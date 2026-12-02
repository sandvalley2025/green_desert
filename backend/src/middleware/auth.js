import { Admin } from "../modules/auth/auth.model.js";
import { ACCESS_COOKIE, verifyAccess } from "../utils/tokens.js";
import { unauthorized } from "../utils/ApiError.js";

export async function requireAuth(req, _res, next) {
  try {
    const token = req.cookies?.[ACCESS_COOKIE];
    if (!token) throw unauthorized("Not authenticated");
    let payload;
    try {
      payload = verifyAccess(token);
    } catch {
      throw unauthorized("Session expired");
    }
    const admin = await Admin.findById(payload.sub);
    if (!admin || admin.tokenVersion !== payload.tv) throw unauthorized("Session expired");
    req.admin = admin;
    next();
  } catch (e) {
    next(e);
  }
}
