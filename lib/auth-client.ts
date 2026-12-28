import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "http://localhost:5000",
  fetchOptions: {
    credentials: "include",
  },
  plugins: [
    inferAdditionalFields({
      user: {
        role: {
          type: ["PATIENT", "OPERATOR", "ADMIN"],
        },
        // Operator-only fields declared for typed signUp / session responses.
        // required: false matches the server so Patient signup needs only the base fields.
        department: { type: "string", required: false },
        specialtyTitle: { type: "string", required: false },
        bmdcLicenseNumber: { type: "string", required: false },
        consultationFeeBdt: { type: "number", required: false },
        clinicAffiliation: { type: "string", required: false },
        city: { type: "string", required: false },
        // Returned as session data, but assigned only by the server.
        status: {
          type: ["PENDING", "ACCEPTED", "REJECTED", "CANCELLED"],
          required: false,
          input: false,
        },
        accountStatus: { type: ["ACTIVE", "INACTIVE"], required: false, input: false },
      },
    }),
  ],
});

export const { signIn, signUp, signOut, useSession } = authClient;
