// SIMULATED login: the chosen role is sent in a header
export async function request(url, role, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: { "content-type": "application/json", "x-role": role },
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error || "Request failed");
  return body;
}
