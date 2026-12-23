import { ArrowLink } from "@/components/ui";
export default function NotFound() {
  return <section className="container-x py-24 text-center"><p className="text-sm font-extrabold uppercase tracking-widest text-coral">404</p><h1 className="mt-2 text-4xl font-extrabold">This pixel is missing</h1><p className="mt-3 text-slate-500">The page you are looking for does not exist.</p><div className="mt-7 flex justify-center"><ArrowLink href="/explore">Explore products</ArrowLink></div></section>;
}
