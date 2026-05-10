// app/theme.js - Royal Obsidian & Electric Blue Theme

export const colors = {
  // Primary - The Abyss
  primary: '#000000',
  background: '#000000',
  surface: '#0A0A0A',      // Near-black for cards
  surfaceLight: '#121212', // Subtle lift
  
  // Accent - Royal Electric Blue
  accent: '#0055FF',       // Pure Royal Blue
  accentLight: '#4488FF',  // For highlights
  accentDark: '#0033AA',   // For pressed states
  
  // Text
  text: '#FFFFFF',
  textSecondary: '#94A3B8', // Cool slate gray
  textMuted: '#475569',    // Darker slate
  blueText: '#0055FF',
  
  // UI Elements
  border: '#1E293B',       // Deep navy-tinted border
  cardBorder: '#2D3748',
  divider: '#0F172A',
  
  // States
  error: '#FF3333',
  success: '#00CC66',
};

export const shadows = {
  glow: {
    shadowColor: '#0055FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 10,
  },
};

export const typography = {
  headline: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 3,        // Editorial spacing
    color: '#0055FF',
    textTransform: 'uppercase',
  },
  body: {
    fontSize: 15,
    color: '#E2E8F0',
    lineHeight: 22,
  },
  caption: {
    fontSize: 11,
    color: '#64748B',
    letterSpacing: 1.5,
    fontWeight: '700',
  },
};