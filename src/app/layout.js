import './globals.css';

export const metadata = {
  title: 'Gift Genie — gifts, picked for them',
  description: 'Shop gifts or let our AI gift assistant call you and pick the perfect gift.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
