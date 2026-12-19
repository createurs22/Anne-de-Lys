import { Suspense } from "react";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { AnneChat } from "./anne-chat";

export const metadata: Metadata = {
  title: "Créer mon lit avec Anne de Lys",
};

async function ChatAvecMessage({ searchParams }: { searchParams: PageProps<"/chat">["searchParams"] }) {
  const { q, projet, c, presentation } = await searchParams;
  return (
    <AnneChat
      premierMessage={typeof q === "string" ? q : undefined}
      projetId={typeof projet === "string" ? projet : undefined}
      conversationId={typeof c === "string" ? c : undefined}
      presentation={presentation === "revelation" ? "revelation" : "deballe"}
    />
  );
}

export default function ChatPage({ searchParams }: PageProps<"/chat">) {
  return (
    <div className="flex h-dvh flex-col bg-white">
      <SiteHeader />
      <Suspense fallback={<AnneChat />}>
        <ChatAvecMessage searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
