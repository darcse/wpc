import {Newsreader, Noto_Serif_KR} from 'next/font/google'

export const fontDisplay = Newsreader({
  subsets: ['latin'],
  weight: ['300', '400'],
  variable: '--font-newsreader',
  display: 'swap',
})

export const fontKoreanSerif = Noto_Serif_KR({
  subsets: ['latin'],
  weight: ['300', '400'],
  variable: '--font-noto-serif-kr',
  display: 'swap',
})

export const siteFontVariables = [
  fontDisplay.variable,
  fontKoreanSerif.variable,
].join(' ')
