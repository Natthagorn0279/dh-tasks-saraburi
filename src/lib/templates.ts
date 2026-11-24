import "server-only";
import { q } from "./db";

export type Tpl = { id: number; name: string; data: Record<string, string> };
export type TplKind = "TICKET" | "DAILY";

// Only these form fields are kept in a template (requests are filed by hospital staff, routine work is logged by the team).
export const TEMPLATE_FIELDS: Record<TplKind, readonly string[]> = {
  TICKET: ["title", "purpose", "description", "category_id", "priority", "assignee_id"],
  DAILY: ["title", "description", "category_id", "minutes", "requester_unit", "requester_name"],
};
export const MAX_TEMPLATES = 30;
export const SHARED = "shared"; // owner of request templates: set by staff in settings, picked by every requester
export const MAX_SHARED = 50;

export const listTemplates = (owner: string, kind: TplKind) =>
  q<Tpl>("SELECT id, name, data FROM templates WHERE owner = $1 AND kind = $2 ORDER BY name", [owner, kind]);
