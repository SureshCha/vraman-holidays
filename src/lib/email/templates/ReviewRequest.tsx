import {
  Html, Head, Body, Container, Heading, Text, Hr, Button, Section,
} from "@react-email/components";

interface ReviewRequestProps {
  name: string;
  packageTitle: string;
  bookingRef: string;
  reviewUrl: string;
  brandName: string;
  footerText: string;
}

export function ReviewRequest({ name, packageTitle, bookingRef, reviewUrl, brandName, footerText }: ReviewRequestProps) {
  return (
    <Html>
      <Head />
      <Body style={{ fontFamily: "Arial, sans-serif", backgroundColor: "#f6f6f6", padding: "20px" }}>
        <Container style={{ backgroundColor: "#fff", padding: "32px", borderRadius: "8px", maxWidth: "500px" }}>
          <Heading as="h1" style={{ fontSize: "20px", marginBottom: "16px" }}>
            How was your trip?
          </Heading>
          <Text>Hi {name},</Text>
          <Text>
            Thank you for travelling with {brandName} on <strong>{packageTitle}</strong>. We hope it
            was a journey to remember.
          </Text>
          <Text>
            Would you share a few words about your experience? It takes two minutes and helps other
            travellers plan their trips. Your booking reference ({bookingRef}) is already filled in,
            so your review will show as a verified traveller review.
          </Text>

          <Section style={{ textAlign: "center", margin: "24px 0" }}>
            <Button
              href={reviewUrl}
              style={{ backgroundColor: "#111827", color: "#fff", padding: "12px 24px", borderRadius: "6px", fontWeight: 600 }}
            >
              Write a review
            </Button>
          </Section>

          <Text style={{ fontSize: "13px", color: "#666" }}>
            Please use the same email address you booked with, so we can match your review to your trip.
          </Text>

          <Hr style={{ margin: "24px 0" }} />
          <Text style={{ fontSize: "12px", color: "#666" }}>{footerText}</Text>
        </Container>
      </Body>
    </Html>
  );
}
