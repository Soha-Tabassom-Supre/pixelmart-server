import { createRemoteJWKSet, jwtVerify } from "jose";
import { ObjectId } from "mongodb";
import { getDB } from "../config/database.js";

const JWKS = createRemoteJWKSet(
  new URL("/api/auth/jwks", process.env.BETTER_AUTH_URL),
);

export const requireJWT = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Authentication token required.",
      });
    }

    const token = authHeader.slice(7);

    const { payload } = await jwtVerify(token, JWKS, {
      issuer: process.env.BETTER_AUTH_URL,
      audience: process.env.BETTER_AUTH_URL,
    });

    if (!payload.sub || !ObjectId.isValid(payload.sub)) {
      return res.status(401).json({
        message: "Invalid authentication token.",
      });
    }

    const usersCollection = getDB().collection("users");

    const user = await usersCollection.findOne({
      _id: new ObjectId(payload.sub),
    });

    if (!user) {
      return res.status(401).json({
        message: "User not found.",
      });
    }

    if (user.accountStatus !== "active") {
      return res.status(403).json({
        message: "Your account is blocked.",
      });
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      accountStatus: user.accountStatus,
      sellerStatus: user.sellerStatus,
    };

    next();
  } catch (error) {
    console.error("Authentication error:", error.message);

    if (
      error.code?.startsWith("ERR_JWT") ||
      error.code?.startsWith("ERR_JWS") ||
      error.code?.startsWith("ERR_JWKS")
    ) {
      return res.status(401).json({
        message: "Invalid or expired authentication token.",
      });
    }

    next(error);
  }
};
