import { ArrowLink } from "@/components/ui";
export default function UnauthorizedPage() {
  return <section className="container-x py-24 text-center"><p className="text-sm font-extrabold uppercase tracking-widest text-coral">401 / 403</p><h1 className="mt-2 text-4xl font-extrabold">Unauthorized</h1><p className="mt-3 text-slate-500">Please sign in with an account that has access to this area.</p><div className="mt-7 flex justify-center"><ArrowLink href="/login">Go to login</ArrowLink></div></section>;
}
