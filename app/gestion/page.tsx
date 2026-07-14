import { requireChatGPTUser, chatGPTSignOutPath } from "../chatgpt-auth";
import { ManagementClient } from "./management-client";

export const dynamic = "force-dynamic";
const ADMIN_EMAIL = "energia.rionegro@gmail.com";

export default async function ManagementPage() {
  const user = process.env.NODE_ENV === "production" ? await requireChatGPTUser("/gestion") : { email: ADMIN_EMAIL, displayName: "Modo de desarrollo", fullName: null };
  const allowed = user.email.toLocaleLowerCase() === ADMIN_EMAIL;

  if (!allowed) return <main className="loading"><div><strong>Esta cuenta no tiene permiso de edición.</strong><p>Ingresaste como {user.email}.</p><a href={chatGPTSignOutPath("/")}>Cerrar sesión</a></div></main>;

  return <ManagementClient userEmail={user.email} signOutPath={chatGPTSignOutPath("/")} />;
}
