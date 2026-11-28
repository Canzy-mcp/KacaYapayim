import { LocationPage, locationMetadata } from "@/lib/marketing/location-view";

// /usta-bul/sehir/[il]/[meslek]. Segment is named [x] because it is [ilce] one level deeper (Next requires one slug name per level).
type Props = { params: Promise<{ il: string; x: string }> };
export async function generateMetadata({ params }: Props) { const { il, x } = await params; return locationMetadata({ il, meslek: x }); }
export default async function Page({ params }: Props) { const { il, x } = await params; return LocationPage({ il, meslek: x }); }
