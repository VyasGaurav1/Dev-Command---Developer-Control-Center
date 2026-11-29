import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { AuthForm } from "@/components/auth-form"
import { auth } from "@/lib/auth"
import { safeAuthRedirect } from "@/lib/auth-redirect"

type SignInPageProps = { searchParams: Promise<{ callbackURL?: string | string[] }> }

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const [{ callbackURL }, session] = await Promise.all([
    searchParams,
    auth.api.getSession({ headers: await headers() }),
  ])
  const destination = safeAuthRedirect(callbackURL)
  if (session?.user) redirect(destination)

  return <AuthForm mode="sign-in" callbackURL={destination} />
}
