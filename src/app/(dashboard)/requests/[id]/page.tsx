import type { Metadata } from "next";
import Link from "next/link";
import { RequestDetails } from "@/features/requests/request-details";

export async function generateMetadata({
  params,
}: PageProps<"/requests/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: `Request ${id}` };
}

export default async function RequestDetailsPage({
  params,
}: PageProps<"/requests/[id]">) {
  const { id } = await params;

  return (
    <>
      <Link
        href="/"
        className="mb-4 inline-block text-sm text-blue-700 underline-offset-2 hover:underline"
      >
        ← Back to dashboard
      </Link>
      <RequestDetails id={id} />
    </>
  );
}
