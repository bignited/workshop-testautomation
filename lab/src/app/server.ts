import { createApp } from "./create-app";

const port = Number(process.env.PORT ?? 3000);
const paymentUrl = process.env.PAYMENT_URL || undefined;

createApp({ paymentUrl }).listen(port, () => {
  console.log(`Webshop running on http://localhost:${port}`);
  console.log(paymentUrl ? `Payments go to ${paymentUrl}` : "Payments use the built-in fake provider");
});
