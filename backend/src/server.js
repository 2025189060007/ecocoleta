const app = require('./app');
const { port } = require('./config/env');

app.listen(port, () => {
  console.log(`EcoColeta API rodando na porta ${port}`);
});