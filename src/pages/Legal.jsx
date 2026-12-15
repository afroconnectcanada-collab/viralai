// Starter legal pages. These are plain-language DRAFTS written from the VIRALAI spec.
// They are not legal advice. Have a qualified lawyer in Canada review them (PIPEDA, Quebec Law 25,
// CASL; and COPPA, CCPA/CPRA, BIPA/CUBI before US launch) and replace the placeholders.
import { Badge, Card } from "@/components/ui";
import { BRAND } from "@/lib/brand";

function Page({ title, children }) {
  return (
    <article className="mx-auto max-w-2xl space-y-5">
      <Badge tone="warning">Draft — pending legal review</Badge>
      <h1 className="font-display text-h2">{title}</h1>
      <div className="space-y-4 leading-relaxed text-muted [&_h2]:mt-6 [&_h2]:text-h3 [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc">{children}</div>
    </article>
  );
}

const contact = BRAND.SUPPORT_EMAIL ? <> at <a className="underline" href={`mailto:${BRAND.SUPPORT_EMAIL}`}>{BRAND.SUPPORT_EMAIL}</a></> : " using the contact details we publish on this page";

export function Terms() {
  return (
    <Page title="Terms of Service">
      <p>VIRALAI lets you turn photos into short AI-generated videos and share them. By using VIRALAI you agree to these terms and to our Community Guidelines.</p>
      <h2>Your account</h2>
      <ul>
        <li>You must meet the minimum age shown at sign-up to upload photos.</li>
        <li>Keep your login secure. You're responsible for activity on your account.</li>
      </ul>
      <h2>Your photos and videos</h2>
      <ul>
        <li>You may only upload photos of yourself, or of people who gave you permission.</li>
        <li>You keep your rights in your photos. You give VIRALAI permission to process them to make your videos and to show videos you choose to share.</li>
        <li>Every video is AI-generated and labelled as such. Don't present it as real footage of real events.</li>
      </ul>
      <h2>Credits</h2>
      <ul>
        <li>Credits are held when a video starts and charged only when it's made. Failed or cancelled videos return their credits.</li>
        <li>Free credits have no cash value.</li>
      </ul>
      <h2>Removal</h2>
      <p>We may remove content or suspend accounts that break these terms or the Community Guidelines. Anyone can ask us to remove a video through our takedown form.</p>
      <h2>Contact</h2>
      <p>Questions? Reach us{contact}.</p>
    </Page>
  );
}

export function Privacy() {
  return (
    <Page title="Privacy Policy">
      <p>We collect only what we need to make and share your videos.</p>
      <h2>What we collect</h2>
      <ul>
        <li>Account details: email, username, display name.</li>
        <li>Photos you upload. We remove location (GPS/EXIF) data before storing them.</li>
        <li>Videos we generate for you, and records of your consent to use each photo.</li>
        <li>Usage events (for example, when a video is created) to improve the service.</li>
      </ul>
      <h2>How we use it</h2>
      <ul>
        <li>To generate your videos. Your photo is sent securely to our AI video provider (Runway) for this purpose only.</li>
        <li>To run automated safety checks that block harmful content.</li>
        <li>We don't sell your personal information.</li>
      </ul>
      <h2>Who can see your content</h2>
      <p>Your photos and videos are private. A video becomes viewable by others only when you share its link. You can make it private again or delete it at any time.</p>
      <h2>Retention</h2>
      <p>Deleted videos disappear immediately and are permanently removed after a short retention period.</p>
      <h2>Your rights</h2>
      <p>You can ask for a copy of your data, a correction, or deletion of your account. Contact us{contact}. Quebec residents have additional rights under Law 25.</p>
    </Page>
  );
}

export function Guidelines() {
  return (
    <Page title="Community Guidelines">
      <p>VIRALAI is for fun, creative, feel-good videos. Keep it that way.</p>
      <Card className="space-y-2">
        <p className="font-semibold text-ink">Not allowed</p>
        <ul>
          <li>Photos of anyone who hasn't agreed to be in your video.</li>
          <li>Photos of anyone under 18.</li>
          <li>Nudity, sexual content, or content that sexualizes anyone.</li>
          <li>Impersonating real people, including celebrities and politicians, or deepfakes meant to deceive.</li>
          <li>Harassment, bullying, hate, violence or humiliation.</li>
          <li>Content that infringes someone else's copyright or trademarks.</li>
        </ul>
      </Card>
      <p>We use automated checks and human review. Repeated or serious violations lead to removal and account suspension. If we removed something by mistake, contact us and we'll take another look.</p>
    </Page>
  );
}
