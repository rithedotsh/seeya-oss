// Text-message confirmations are a paid Seeya feature. The Twilio code lives in /ee
// under a commercial license; without SEEYA_EE=1 texting simply stays off.
export { sendText, textsEnabled, textsOptIn } from '@/ee/sms/twilio'
