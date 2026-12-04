// LinkedIn API v2 client
// Docs: https://learn.microsoft.com/en-us/linkedin/shared/integrations/people/profile-api
// Required OAuth scopes: openid, profile, email, w_member_social

const LINKEDIN_API = "https://api.linkedin.com/v2";
const LINKEDIN_REST = "https://api.linkedin.com/rest";
const AUTH_URL = "https://www.linkedin.com/oauth/v2/authorization";
const TOKEN_URL = "https://www.linkedin.com/oauth/v2/accessToken";

export const SCOPES = ["openid", "profile", "email", "w_member_social"];

export function buildAuthUrl(state: string): string {
  const params = new URLSearchParams({
    response_type: "code",
    client_id: process.env.LINKEDIN_CLIENT_ID!,
    redirect_uri: process.env.LINKEDIN_REDIRECT_URI!,
    state,
    scope: SCOPES.join(" "),
  });
  return `${AUTH_URL}?${params}`;
}

export async function exchangeCode(code: string): Promise<{
  access_token: string;
  expires_in: number;
  refresh_token?: string;
}> {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: process.env.LINKEDIN_REDIRECT_URI!,
      client_id: process.env.LINKEDIN_CLIENT_ID!,
      client_secret: process.env.LINKEDIN_CLIENT_SECRET!,
    }),
  });
  if (!res.ok) throw new Error(`Token exchange failed: ${await res.text()}`);
  return res.json();
}

export async function getProfile(accessToken: string): Promise<{
  sub: string;
  name: string;
  given_name: string;
  family_name: string;
  picture?: string;
  headline?: string;
}> {
  const res = await fetch(`${LINKEDIN_API}/userinfo`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`Profile fetch failed: ${await res.text()}`);
  return res.json();
}

export interface PostContent {
  text: string;
  linkUrl?: string;
  // Media support: upload via LinkedIn Asset API first, then reference assetUrn here
  mediaAssetUrn?: string;
  visibility?: "PUBLIC" | "CONNECTIONS";
}

export async function createPost(
  accessToken: string,
  authorUrn: string, // "urn:li:person:{id}"
  content: PostContent
): Promise<{ id: string }> {
  const body: Record<string, unknown> = {
    author: authorUrn,
    lifecycleState: "PUBLISHED",
    specificContent: {
      "com.linkedin.ugc.ShareContent": {
        shareCommentary: { text: content.text },
        shareMediaCategory: content.linkUrl ? "ARTICLE" : content.mediaAssetUrn ? "IMAGE" : "NONE",
        ...(content.linkUrl && {
          media: [{ status: "READY", originalUrl: content.linkUrl }],
        }),
        ...(content.mediaAssetUrn && {
          media: [{ status: "READY", media: content.mediaAssetUrn }],
        }),
      },
    },
    visibility: {
      "com.linkedin.ugc.MemberNetworkVisibility": content.visibility ?? "PUBLIC",
    },
  };

  const res = await fetch(`${LINKEDIN_REST}/ugcPosts`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      "X-Restli-Protocol-Version": "2.0.0",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) throw new Error(`Post failed: ${await res.text()}`);
  const location = res.headers.get("x-restli-id") ?? res.headers.get("location") ?? "";
  return { id: location };
}
