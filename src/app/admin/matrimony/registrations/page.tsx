import { Suspense } from "react";

import RegistrationsManager from "@/components/admin/registrations/RegistrationsManager";

export default function MatrimonyRegistrationsPage() {
  return (
    <Suspense fallback={null}>
      <RegistrationsManager />
    </Suspense>
  );
}
