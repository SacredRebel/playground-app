import { createClient } from '@supabase/supabase-js';
import { runtimeConfig } from '../flags';
export const backend = runtimeConfig.backend ? createClient(runtimeConfig.backend.url,runtimeConfig.backend.publicKey) : null;
