import { z } from "./z";

export async function get<T>(path: string, schema?: z.ZodType<T>) {
  const res = await fetch(path);
  const json = await res.json();
  if (schema) schema.parse(json);
  return json as T;
}