// React Router's NavLink match: the path itself, or (without `end`) any path below it.
export function isNavActive(pathname: string, to: string, end: boolean): boolean {
  if (pathname === to) return true;
  if (end) return false;
  const prefix = to.endsWith("/") ? to : `${to}/`;
  return to !== "/" && pathname.startsWith(prefix);
}
