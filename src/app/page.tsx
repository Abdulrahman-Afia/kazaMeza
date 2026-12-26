import storeData from "@/data/store.json";
import type { StoreData } from "@/types/store";
import { StoreClient } from "@/components/StoreClient";

export default function HomePage() {
  return <StoreClient store={storeData as StoreData} />;
}
