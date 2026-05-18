import './globals.css';

export const metadata = {
    title: 'SocialCircle',
    description: 'Social networking platform',
};

export default function RootLayout({ children }) {
    return (
        <html lang="en">
            <body>{children}</body>
        </html>
    );
}