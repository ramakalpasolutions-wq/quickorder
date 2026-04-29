/**
 * Root Layout
 * Fixed: viewport and themeColor moved to separate viewport export
 * as required by Next.js 15+
 */

import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '../context/AuthContext.js';
import { CartProvider } from '../context/CartContext.js';
import { OrderProvider } from '../context/OrderContext.js';

// ─── Fonts ────────────────────────────────────────────────────────────────────
const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets:  ['latin']
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets:  ['latin']
});

// ─── Viewport export (required for themeColor in Next.js 15+) ────────────────
export const viewport = {
  width:          'device-width',
  initialScale:   1,
  maximumScale:   1,
  themeColor:     '#6366f1'
};

// ─── Metadata (no viewport or themeColor here) ────────────────────────────────
export const metadata = {
  title: {
    default:  'QuickDrop - Deliver Anything, Anywhere',
    template: '%s | QuickDrop'
  },
  description: 'Order food, groceries, medicines, and more. Delivered in minutes with real-time tracking.',
  keywords:    ['delivery', 'food delivery', 'grocery delivery', 'hyperlocal', 'quickdrop'],
  authors:     [{ name: 'QuickDrop' }],
  creator:     'QuickDrop',
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  openGraph: {
    type:        'website',
    locale:      'en_IN',
    title:       'QuickDrop - Deliver Anything, Anywhere',
    description: 'Order food, groceries, medicines, and more. Delivered in minutes.',
    siteName:    'QuickDrop'
  },
  twitter: {
    card:        'summary_large_image',
    title:       'QuickDrop - Deliver Anything, Anywhere',
    description: 'Order food, groceries, medicines, and more. Delivered in minutes.'
  }
};

// ─── Root Layout ──────────────────────────────────────────────────────────────
export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="antialiased min-h-screen bg-background text-foreground">

        <AuthProvider>
          <CartProvider>
            <OrderProvider>

              {children}

              <Toaster
                position="top-center"
                gutter={8}
                containerStyle={{ top: 20 }}
                toastOptions={{
                  duration: 3000,
                  style: {
                    background:   '#1e1e2e',
                    color:        '#ffffff',
                    borderRadius: '12px',
                    fontSize:     '14px',
                    fontWeight:   '500',
                    padding:      '12px 16px',
                    boxShadow:    '0 10px 40px rgba(0,0,0,0.2)'
                  },
                  success: {
                    duration: 2500,
                    iconTheme: { primary: '#10b981', secondary: '#ffffff' }
                  },
                  error: {
                    duration: 4000,
                    iconTheme: { primary: '#ef4444', secondary: '#ffffff' }
                  },
                  loading: {
                    duration: Infinity
                  }
                }}
              />

            </OrderProvider>
          </CartProvider>
        </AuthProvider>

      </body>
    </html>
  );
}