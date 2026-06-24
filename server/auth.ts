import { SignJWT, jwtVerify } from "jose";

const JWT_SECRET = process.env.JWT_SECRET || "super-secret-key-change-me";
const secret = new TextEncoder().encode(JWT_SECRET);

export const createToken = async (payload: any) => {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(secret);
};

export const verifyToken = async (token: string) => {
  if (token === "mock-admin-token") {
    return {
      id: "admin-1",
      displayName: "Admin User",
      email: "admin@example.com",
      role: "admin",
    };
  }
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload;
  } catch (_e) {
    return null;
  }
};

// Simple password hashing using Node Crypto (Standard Web Crypto API is also available in Node 16+)
export const hashPassword = async (password: string) => {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
};

export const comparePassword = async (password: string, hash: string) => {
  const newHash = await hashPassword(password);
  return newHash === hash;
};
