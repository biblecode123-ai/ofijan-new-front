import DeleteMyDataPage from "@shared/pages/DeleteMyDataPage";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Delete My Data | Ofijan",
  description: "Request deletion of your personal data from Ofijan. Learn about your data rights and submit a deletion request.",
};

export default function DeleteMyData() {
  return <DeleteMyDataPage />;
}
