import Link from "next/link";

export default function BrandLink({ href = "/" }: { href?: "/" | "/interview" }) {
  return <Link href={href} className="inline-flex w-fit shrink-0 items-center gap-2.5 rounded-lg font-semibold tracking-tight hover:text-indigo-700">
    <span aria-hidden="true" className="grid size-9 place-items-center rounded-xl bg-indigo-700">
      <span className="relative flex h-3.5 w-4 flex-col justify-center gap-0.5 rounded-sm border border-white px-0.5 after:absolute after:-bottom-0.5 after:left-0.5 after:size-1 after:rotate-45 after:border-r after:border-b after:border-white after:bg-indigo-700">
        <span className="h-px w-2 bg-white" />
        <span className="h-px w-1.5 bg-white" />
      </span>
    </span>
    Interview Me
  </Link>;
}
