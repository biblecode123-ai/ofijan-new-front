import "server-only";
import { API_BASE_URL } from '../config';

const OFIJAN_API_BASE = API_BASE_URL;

export const SESSION_COOKIE_NAME = "ofijan_token";

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  role: string;
};

export async function getUserBySessionToken(token: string): Promise<PublicUser | null> {
  if (!token) {
    console.log("No token provided to getUserBySessionToken");
    return null;
  }

  try {
    console.log("Calling profile with token:", token.substring(0, 10) + "...");
    const response = await fetch(`${OFIJAN_API_BASE}/profile`, {
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      cache: "no-store"
    });

    if (!response.ok) {
      console.log("Profile endpoint returned:", response.status, response.statusText);
      return null;
    }

    const data = await response.json();
    // Support both direct user object and wrapped user/data objects
    const user = data.user || data.data || data;
    return user;
  } catch (error) {
    console.error("Error fetching user:", error);
    return null;
  }
}

export async function deleteSession(token: string): Promise<void> {
  if (!token) {
    return;
  }

  try {
    await fetch(`${OFIJAN_API_BASE}/logout`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    console.error("Error logging out:", error);
  }
}
