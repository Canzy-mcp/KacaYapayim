import { LocationPage, locationMetadata } from "@/lib/marketing/location-view";

type Props = { params: Promise<{ il: string }> };
export async function generateMetadata({ params }: Props) { return locationMetadata(await params); }
export default async function Page({ params }: Props) { return LocationPage(await params); }
