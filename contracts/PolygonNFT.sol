// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
 
import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Strings.sol";
 
contract PolygonNFT is ERC721, ERC721URIStorage, Ownable, ReentrancyGuard {
    using Strings for uint256;
 
    uint256 public constant MAX_SUPPLY = 5;
    uint256 public mintPrice = 1 ether;
    uint256 private _nextTokenId;
    string  private _baseTokenURI;
 
    event Minted(address indexed to, uint256 indexed tokenId, uint256 pricePaid);
    event MintPriceUpdated(uint256 oldPrice, uint256 newPrice);
    event Withdrawn(address indexed to, uint256 amount);
    event BaseURIUpdated(string newBaseURI);
 
    error MaxSupplyReached();
    error InsufficientPayment(uint256 sent, uint256 required);
    error WithdrawFailed();
    error ZeroAddress();
 
    constructor(address initialOwner, string memory baseURI)
        ERC721("PolygonNFT", "PNFT")
        Ownable(initialOwner)
    {
        if (initialOwner == address(0)) revert ZeroAddress();
        _baseTokenURI = baseURI;
    }
 
    function mint(address to) external payable nonReentrant returns (uint256) {
        if (to == address(0))           revert ZeroAddress();
        if (_nextTokenId >= MAX_SUPPLY)  revert MaxSupplyReached();
        if (msg.value != mintPrice)      revert InsufficientPayment(msg.value, mintPrice);
        uint256 tokenId = _nextTokenId;
        _nextTokenId++;
        _safeMint(to, tokenId);
        emit Minted(to, tokenId, msg.value);
        return tokenId;
    }
 
    function setMintPrice(uint256 newPrice) external onlyOwner {
        uint256 old = mintPrice;
        mintPrice = newPrice;
        emit MintPriceUpdated(old, newPrice);
    }
 
    function setBaseURI(string calldata newBaseURI) external onlyOwner {
        _baseTokenURI = newBaseURI;
        emit BaseURIUpdated(newBaseURI);
    }
    function withdraw() external onlyOwner nonReentrant {
        uint256 balance = address(this).balance;
        (bool success, ) = payable(owner()).call{value: balance}("");
        if (!success) revert WithdrawFailed();
        emit Withdrawn(owner(), balance);
    }
 
    function totalSupply() external view returns (uint256) { return _nextTokenId; }
    function remainingSupply() external view returns (uint256) { return MAX_SUPPLY - _nextTokenId; }
 
    function _baseURI() internal view override returns (string memory) {
        return _baseTokenURI;
    }
 
    function tokenURI(uint256 tokenId)
        public view override(ERC721, ERC721URIStorage) returns (string memory)
    {
        _requireOwned(tokenId);
        return string(abi.encodePacked(_baseTokenURI, tokenId.toString(), ".json"));
    }
 
    function supportsInterface(bytes4 interfaceId)
        public view override(ERC721, ERC721URIStorage) returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
