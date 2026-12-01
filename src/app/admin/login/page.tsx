import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { Container, Section } from "@/components/layout";
import { getCurrentAdminSession } from "@/lib/auth/session";

export default async function AdminLoginPage() {
  const session = await getCurrentAdminSession();
  if (session) {
    redirect("/admin");
  }

  return (
    <main id="main-content" tabIndex={-1}>
      <Section polarity="subtle" spacing="lg">
        <Container>
          <AdminLoginForm />
        </Container>
      </Section>
    </main>
  );
}
