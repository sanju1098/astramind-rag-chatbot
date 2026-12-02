import Link from "next/link";
import { FaGithub, FaLinkedinIn } from "react-icons/fa6";

const legalLinks = [
  { name: "Privacy Policy", href: "/privacy" },
  { name: "Terms of Use", href: "/terms" },
];

const socials = [
  {
    name: "GitHub",
    href: "https://github.com/sanju1098/astramind-rag-chatbot",
    Icon: FaGithub,
  },
  {
    name: "LinkedIn",
    href: "https://www.linkedin.com/in/sanjay-kumar-s-r",
    Icon: FaLinkedinIn,
  },
];

const linkClass =
  "rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto w-full border-t border-border bg-footer-bg">
      <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="space-y-2">
            <Link
              href="/"
              aria-label="AstraMind home"
              className="inline-block rounded-sm font-display text-2xl font-medium tracking-tight"
            >
              <span className="text-foreground">Astra</span>
              <span className="text-primary">Mind</span>
            </Link>

            <p className="text-sm text-muted-foreground">
              Your personal knowledge workspace.
            </p>
          </div>

          <ul aria-label="Social links" className="flex items-center gap-2">
            {socials.map(({ name, href, Icon }) => (
              <li key={name}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={name}
                  className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <Icon aria-hidden="true" className="size-4" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 flex flex-col gap-4 border-t border-border pt-6 md:flex-row md:items-center md:justify-between">
          <nav aria-label="Legal navigation">
            <ul className="flex flex-wrap items-center gap-x-6 gap-y-2">
              {legalLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={linkClass}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <p className="text-sm text-muted-foreground">
            &copy; {year} AstraMind. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
