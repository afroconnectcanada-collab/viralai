import { Button, EmptyState } from "@/components/ui";

export default function NotFound() {
  return <EmptyState title="This page went viral… somewhere else" body="We couldn't find what you were looking for." action={<Button to="/">Go home</Button>} />;
}
