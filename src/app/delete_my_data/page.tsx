import { buildPageMetadata } from "@shared/lib/seo";
import DeleteMyDataPage from "@shared/pages/DeleteMyDataPage";
import { Metadata } from "next";

export const metadata: Metadata = buildPageMetadata({
  title: "Delete My Data",
  description: "Request deletion of your Ofijan account and personal data.",
  path: "/delete_my_data",
});

export default function DeleteMyData() {
  return <DeleteMyDataPage />;
}
