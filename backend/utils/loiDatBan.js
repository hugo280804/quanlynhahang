class LoiDatBan extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = "LoiDatBan";
    this.statusCode = statusCode;
  }
}

module.exports = LoiDatBan;