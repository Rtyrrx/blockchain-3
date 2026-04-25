// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC4626} from "@openzeppelin/contracts/token/ERC20/extensions/ERC4626.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

contract Vault is ERC20, ERC4626, Ownable {
    using SafeERC20 for IERC20;

    event Harvest(uint256 assetsAdded);

    constructor(
        IERC20 asset_,
        address initialOwner
    ) ERC20("Assignment Vault Share", "AVS") ERC4626(asset_) Ownable(initialOwner) {}

    function decimals() public view override(ERC20, ERC4626) returns (uint8) {
        return super.decimals();
    }

    function harvest(uint256 assetsAdded) external onlyOwner {
        require(assetsAdded > 0, "harvest=0");
        IERC20(asset()).safeTransferFrom(msg.sender, address(this), assetsAdded);
        emit Harvest(assetsAdded);
    }
}
