// One immutable account scope per document. Never reassign an active scope.
let scope = null;
export function bindWorkspace(uid, legacyOwner) {
  if (scope && scope.uid !== uid) return false;
  if (!scope) scope = Object.freeze({uid, legacy: uid === legacyOwner});
  return true;
}
export function workspaceScope() {
  if (!scope) throw new Error("Workspace not initialized");
  return scope;
}
export function scopedDatabase(base) {
  const {uid, legacy} = workspaceScope();
  return legacy ? base : `${base}::${uid}`;
}
export function scopedPreference(base) {
  const {uid, legacy} = workspaceScope();
  return legacy ? base : `${base}::${uid}`;
}
