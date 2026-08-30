"use strict"

const urlParser = require("url-parser")

window.urlParser = urlParser

const audioPorts = require("./Native/audio")
const visPorts = require("./Native/vis")
const localStoragePorts = require("./Native/localStorage")
const tutorialPorts = require("./Native/tutorial")

require("./index.html")
require("./Stylesheets.elm")

const Elm = require("./Main.elm")
const mountNode = document.getElementById("main")

const code = urlParser.parse(window.location.href, true).query.code
const spotifyCode = code ? code : ""

const authData = JSON.parse(localStorage.getItem('spotify-auth-data'))

const app = Elm.Main.embed(mountNode, {
  spotifyConfig: {
    clientId: process.env.CLIENT_ID,
    clientSecret: process.env.CLIENT_SECRET,
    redirectUri: process.env.REDIRECT_URI
  },
  auth: authData ? {
    accessToken: authData.access_token,
    expiresIn: Number(authData.expires_in),
    tokenType: authData.token_type
  } : null
})

audioPorts(app)
visPorts(app)
localStoragePorts(app)
tutorialPorts(app)
const artistSearchDebounceMs = 300
let artistSearchTimer = null
const originalOpen = XMLHttpRequest.prototype.open
const originalSend = XMLHttpRequest.prototype.send

XMLHttpRequest.prototype.open = function (method, url) {
  this.artistSearchUrl = url
  return originalOpen.apply(this, arguments)
}

XMLHttpRequest.prototype.send = function (body) {
  const url = typeof this.artistSearchUrl === "string" ? this.artistSearchUrl : ""
  const isArtistSearch =
    /api\.spotify\.com\/v1\/search/i.test(url) &&
    /type=artist/i.test(url)

  if (isArtistSearch) {
    if (artistSearchTimer !== null) {
      clearTimeout(artistSearchTimer)
    }

    const xhr = this
    artistSearchTimer = setTimeout(function () {
      artistSearchTimer = null

      if (xhr.readyState === 1) {
        originalSend.call(xhr, body)
      }
    }, artistSearchDebounceMs)
    return
  }

  return originalSend.apply(this, arguments)
}
