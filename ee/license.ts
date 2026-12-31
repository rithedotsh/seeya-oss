// Seeya Enterprise Edition. Licensed under ee/LICENSE, not the AGPL. See ee/README.md.
// Features in /ee only switch on when SEEYA_EE=1. Running them in production needs a
// commercial agreement with Seeya; trying them in development and testing is allowed.
export const eeEnabled = process.env.SEEYA_EE === '1'
