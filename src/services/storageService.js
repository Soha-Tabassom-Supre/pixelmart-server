import { supabase } from "../config/supabase.js";

export const uploadFile = async (bucket, filePath, file) => {
  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(filePath, file.buffer, {
      contentType: file.detectedMimeType || file.mimetype,
      upsert: false,
    });

  if (error) {
    const uploadError = new Error("File upload failed.");
    uploadError.statusCode = 502;
    uploadError.cause = error;

    throw uploadError;
  }
  
  return data.path;
};

export const deleteFiles = async (bucket, filePaths) => {
  if (!filePaths.length) return;

  const { error } = await supabase.storage.from(bucket).remove(filePaths);

  if (error) {
    console.error("Storage cleanup failed:", error.message);
  }
};

export const getPublicFileUrl = (bucket, filePath) => {
  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);

  return data.publicUrl;
};
