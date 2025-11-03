const approuter = require('@sap/approuter');
const xsenv = require('@sap/xsenv');
const morgan = require('morgan');
const jwt = require('jsonwebtoken');

const ar = approuter();
xsenv.loadEnv();

ar.beforeRequestHandler.use((req, res, next) => {
  req._start = process.hrtime.bigint();
  next();
});

/**
 * 커스텀 로깅
 */
morgan.token('id', req => req.user && req.user?.name);
morgan.token('user', req => {
  return (jwt.decode(req.user?.token.accessToken)?.family_name || '') + jwt.decode(req.user?.token.accessToken)?.given_name;
});
morgan.token('duration_ms', req => {
  if (!req._start) return 0;
  const diff = Number(process.hrtime.bigint() - req._start);
  return Math.round(diff / 1e6);
})
morgan.token("correlation_id", req => req.correlationId);

const jsonFormat = (tokens, req, res) => JSON.stringify({
  timestamp: new Date().toISOString(),
  method: tokens.method(req, res),
  url: tokens.url(req, res),
  status: Number(tokens.status(req, res)),
  id: tokens.id(req, res),
  user: tokens.user(req, res),
  duration_ms: tokens.duration_ms(req, res)
});

ar.beforeRequestHandler.use(morgan(jsonFormat, { stream: process.stdout }));



/**
 * 서버(Approuter) 에 설정된 세션타임아웃 리턴 api
 */
ar.beforeRequestHandler.use("/sessionCheck", function (req, res) {
  let a = jwt.decode(req.user.token)
  let sessionTimeout = '';
  req.sessionStore.getSessionTimeout(req.sessionID, (err, time) => { sessionTimeout = time })
  res.end(JSON.stringify({ 'sessionTimeout': sessionTimeout }));
});


/**
 * 유저 정보 api
 */
ar.beforeRequestHandler.use("/self", function (req, res) {
  res.end(JSON.stringify({ id: req.user.id, name: req.user.name, scopes: req.user.scopes }));
});

/**
 * Approuter 구동
 */
ar.start({}, async () => {
  
});