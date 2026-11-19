
import { applyDecorators, BadRequestException, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { diskStorage } from "multer";
import { extname } from "path";
import { randomUUID } from "crypto";

export const imageMulterOptions = {
  storage: diskStorage({
    destination: "./uploads",
    filename: (req, file, callback) => {
      callback(null, randomUUID() + extname(file.originalname));
    },
  }),
  fileFilter: (_req: any, file: any, callback: any) => {
    if (file.mimetype.startsWith("image/")) {
      callback(null, true);
    } else {
      callback(new BadRequestException("not supported type"), false);
    }
  },
  limits: { fileSize: 1024 * 1024 * 4 }, // 4 MB
};

// Reusable decorator: @ImageUpload("image")
export const ImageUpload = (fieldName = "image") =>
  applyDecorators(UseInterceptors(FileInterceptor(fieldName, imageMulterOptions)));