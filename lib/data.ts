// 只在建置時(server component)使用,避免整包資料進瀏覽器
import json from "@/data/data.json";
import type { Data } from "./types";

export const data = json as unknown as Data;
