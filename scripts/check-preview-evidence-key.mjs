#!/usr/bin/env node
// Read-only public-recipient check before CI allocates a state directory or mount.
import {evidenceRecipient} from './runtime-env/private-evidence.mjs'
try{const {recipientSHA256}=evidenceRecipient(process.env.STARTER_PREVIEW_EVIDENCE_PUBLIC_KEY);console.log(JSON.stringify({status:'verified',recipientSHA256}))}
catch(error){console.error('Invalid STARTER_PREVIEW_EVIDENCE_PUBLIC_KEY: '+error.message);process.exitCode=1}
