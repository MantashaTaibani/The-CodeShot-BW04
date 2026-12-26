// Imported first so server/.env is loaded before other modules read it.
try{process.loadEnvFile(new URL('../.env',import.meta.url))}catch(e){if(e.code!=='ENOENT')throw e}
