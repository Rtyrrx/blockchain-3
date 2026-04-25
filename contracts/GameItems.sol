// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC1155} from "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import {ERC1155Burnable} from "@openzeppelin/contracts/token/ERC1155/extensions/ERC1155Burnable.sol";
import {ERC1155Supply} from "@openzeppelin/contracts/token/ERC1155/extensions/ERC1155Supply.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

contract GameItems is ERC1155, ERC1155Burnable, ERC1155Supply, Ownable {
    uint256 public constant GOLD = 1;
    uint256 public constant WOOD = 2;
    uint256 public constant IRON = 3;
    uint256 public constant LEGENDARY_SWORD = 1001;
    uint256 public constant DRAGON_SHIELD = 1002;

    error UnsupportedCraftItem(uint256 itemId);

    event Crafted(
        address indexed player,
        uint256 indexed itemId,
        uint256[] resourceIds,
        uint256[] resourceAmounts
    );

    constructor(string memory baseUri, address initialOwner) ERC1155(baseUri) Ownable(initialOwner) {}

    function mint(address to, uint256 id, uint256 amount, bytes calldata data) external onlyOwner {
        _mint(to, id, amount, data);
    }

    function mintBatch(
        address to,
        uint256[] calldata ids,
        uint256[] calldata amounts,
        bytes calldata data
    ) external onlyOwner {
        _mintBatch(to, ids, amounts, data);
    }

    function craft(uint256 itemId) external {
        (uint256[] memory resourceIds, uint256[] memory resourceAmounts) = _recipeFor(itemId);

        _burnBatch(msg.sender, resourceIds, resourceAmounts);
        _mint(msg.sender, itemId, 1, "");

        emit Crafted(msg.sender, itemId, resourceIds, resourceAmounts);
    }

    function _recipeFor(
        uint256 itemId
    ) internal pure returns (uint256[] memory resourceIds, uint256[] memory resourceAmounts) {
        if (itemId == LEGENDARY_SWORD) {
            resourceIds = new uint256[](2);
            resourceAmounts = new uint256[](2);
            resourceIds[0] = GOLD;
            resourceIds[1] = IRON;
            resourceAmounts[0] = 100;
            resourceAmounts[1] = 20;
            return (resourceIds, resourceAmounts);
        }

        if (itemId == DRAGON_SHIELD) {
            resourceIds = new uint256[](2);
            resourceAmounts = new uint256[](2);
            resourceIds[0] = WOOD;
            resourceIds[1] = IRON;
            resourceAmounts[0] = 120;
            resourceAmounts[1] = 35;
            return (resourceIds, resourceAmounts);
        }

        revert UnsupportedCraftItem(itemId);
    }

    function _update(
        address from,
        address to,
        uint256[] memory ids,
        uint256[] memory values
    ) internal override(ERC1155, ERC1155Supply) {
        super._update(from, to, ids, values);
    }
}
