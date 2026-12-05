import { Body, Button, Container, Head, Heading, Html, Preview, Text } from 'react-email';

export function NotificationEmail({ text, origin }: { text: string; origin: string }) {
  return <Html lang="es"><Head /><Preview>{text}</Preview>
    <Body style={{ backgroundColor: '#211624', color: '#292e29', padding: '28px 12px', fontFamily: 'Georgia, serif' }}>
      <Container style={{ backgroundColor: '#f1eee5', margin: '0 auto', padding: '32px', maxWidth: '520px' }}>
        <Heading as="h1" style={{ fontSize: '26px', color: '#442b46' }}>Correspondencia de campo</Heading>
        <Text style={{ fontSize: '17px', lineHeight: '27px' }}>{text}</Text>
        <Button href={origin + '/admin'} style={{ backgroundColor: '#442b46', color: '#fff', padding: '12px 18px' }}>Abrir el escritorio del scout</Button>
      </Container>
    </Body>
  </Html>;
}
