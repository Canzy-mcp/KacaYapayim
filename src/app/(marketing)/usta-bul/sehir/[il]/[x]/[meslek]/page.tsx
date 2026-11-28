import { LocationPage, locationMetadata } from "@/lib/marketing/location-view";

// /usta-bul/sehir/[il]/[ilce]/[meslek]
type Props = { params: Promise<{ il: string; x: string; meslek: string }> };
export async function generateMetadata({ params }: Props) { const { il, x, meslek } = await params; return locationMetadata({ il, ilce: x, meslek }); }
export default async function Page({ params }: Props) { const { il, x, meslek } = await params; return LocationPage({ il, ilce: x, meslek }); }
