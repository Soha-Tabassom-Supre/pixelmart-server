import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY,
);

export const testSupabaseConnection = async () => {
  const { data, error } = await supabase.storage.listBuckets();

  if (error) {
    throw new Error(`Supabase connection failed: ${error.message}`);
  }

  console.log(
    "Supabase connected! Buckets:",
    data.map((bucket) => bucket.name),
  );
};
